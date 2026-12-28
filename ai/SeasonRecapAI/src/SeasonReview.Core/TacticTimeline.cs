using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.RegularExpressions;

namespace SeasonReview
{
    /// <summary>EF-3. One match, one reader on the main thread. Only immutable snapshots leave the sampler.</summary>
    internal sealed class TacticTimeline
    {
        internal sealed record Change(int min, string kind, string from, string to);
        private const int Limit = 40;
        internal readonly string Key;
        internal readonly bool Home;
        private Dictionary<string, string> _previous = new();
        private readonly List<Change> _changes = new(Limit);
        internal Change[] Entries { get; private set; } = Array.Empty<Change>();
        private int _slow;
        internal bool Stopped => _slow >= 2;
        private long _next;
        internal string Via { get; private set; }
        internal string Way { get; private set; } = "A";
        internal TacticTimeline(string key, bool home) { Key = key; Home = home; }

        internal bool Due(long now) => !Stopped && now >= _next;
        internal long Every = 30000;
        internal void Started(long now) => _next = now + Every;
        /// <summary>The user has just closed FM's tactics: look soon.</summary>
        internal void Soon(long now) => _next = Math.Min(_next, now + 1500);
        internal void Timed(double ms) { if (ms > 25) _slow++; }

        // Match has a team context of its own. Resolve the actual HomeTeam / AwayTeam object first.
        // Opponent bindings stop at FormationName in both routes, even if our tactic did not answer.
        internal Spec Build()
        {
            bool match = Way == "A";
            Spec Side(bool ours)
            {
                bool home = ours == Home;
                var side = match
                    ? new Spec { MatchTeamContext = true }.Context("isHomeTeam", home)
                    : new Spec().Context("Boolean", true).Context("team", Spec.Self).Context("human", Spec.Human);
                var ip = new Spec { OwnerTeamContext = !match && ours }.Context("InPossession", true);
                if (!ours) ip.Value("FormationName");
                else
                {
                    if (match) ip.Value("Mentality", "MentalityString", "BaselineMentality", "CurrentTacticSlotName", "FormationName");
                    else ip.Value(MyTactic.Head);
                    ip.Value(MyTactic.Instructions);
                }
                return side.Object("Tactic", ip, "IP")
                    .Object("Tactic", new Spec().Context("InPossession", false).Value("FormationName"), "OOP");
            }

            var spec = new Spec { RequestFrames = 8 };
            var view = new Spec { MatchTeamContext = match };
            if (match) view.Object(Home ? "HomeTeam" : "AwayTeam", Side(true), "Us");
            else
            {
                spec.Object("GameCurrentManager", new Spec { CaptureHuman = true }.Value("UniqueId"), MyTactic.Human);
                spec.Object(SeasonSpec.Team, Side(true), "Us");
            }
            view.Object(Home ? "AwayTeam" : "HomeTeam", Side(false), "Them");
            return spec.Global("Match", view, "View");
        }

        // Same minute convention as app.js mcMinute. No time estimate from the real-time interval.
        internal static int? Minute(string clock)
        {
            if (string.IsNullOrWhiteSpace(clock) || clock.Length > 64) return null;
            var m = Regex.Match(clock, @"^\s*(\d{1,3})(?::\d{1,2}|\s*\+\s*(\d{1,2}))?(?!\d)");
            if (!m.Success || !int.TryParse(m.Groups[1].Value, out int min)) return null;
            int.TryParse(m.Groups[2].Value, out int plus);
            return Math.Min(130, min + (m.Value.Contains(':') ? 1 : plus));
        }

        private static string Text(GameRecord row, string field)
        {
            if (row == null) return null;
            var value = SeasonDataBuilder.Text(row.Get(field + ".PropertyValue")) ?? SeasonDataBuilder.Text(row.Get(field));
            return value is null or "?" or "-" or "null" || value.Length > 80 ? null : value;
        }

        /// <summary>Only compare the same answered fields on adjacent reads. A gap is never a change.</summary>
        internal int Take(GameRecord raw, int minute)
        {
            var view = raw?.Items("View").FirstOrDefault();
            var us = (Way == "A" ? view : raw)?.Items("Us").FirstOrDefault();
            var them = view?.Items("Them").FirstOrDefault();
            var ip = us?.Items("IP").FirstOrDefault();
            var now = new Dictionary<string, string>();
            int added = 0;
            void Compare(string kind, string field, string value, string prefix = "")
            {
                if (value == null) return;
                now[field] = value;
                if (!_previous.TryGetValue(field, out var old) || old == value) return;
                if (_changes.Count == Limit) _changes.RemoveAt(0);
                _changes.Add(new Change(minute, kind, prefix + old, prefix + value));
                added++;
            }
            void Shapes(GameRecord side, string kind)
            {
                string before = Text(side?.Items("IP").FirstOrDefault(), "FormationName");
                string after = Text(side?.Items("OOP").FirstOrDefault(), "FormationName");
                Compare(kind, kind + ".ip", before);
                // Avoid two identical markers when the sides changed in both phases in exactly the same way.
                if (after != null && after == before && _previous.TryGetValue(kind + ".oop", out var old)
                    && _previous.TryGetValue(kind + ".ip", out var prev) && prev == old)
                    now[kind + ".oop"] = after;
                else Compare(kind, kind + ".oop", after, "공 없을 때 ");
            }

            foreach (var field in new[] { "MentalityString", "Mentality", "BaselineMentality" })
                if (Text(ip, field) is string v) { Compare("men", field, v); break; }
            Shapes(us, "shape");
            Compare("slot", "CurrentTacticSlotName", Text(ip, "CurrentTacticSlotName"));
            foreach (var field in MyTactic.Instructions) Compare("ti", field, Text(ip, field), field + ":");
            bool answered = now.Count > 0;
            Shapes(them, "opshape");
            if (answered) Via ??= Way;
            else if (Via == null) Way = Way == "A" ? "B" : "A";
            // A route switch must not compare Match against the team read.
            _previous = Via == null ? new() : now;
            if (added != 0) Entries = _changes.ToArray();
            return added;
        }
    }
}
