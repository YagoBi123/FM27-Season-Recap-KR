using System;
using System.Globalization;
using System.Linq;
using System.Text.Json;
using System.Threading.Tasks;

namespace SeasonReview
{
    // Joins the already validated post-match map to the line-up from that same fixture.
    // No data is requested from the live reader, and nothing is attached to the polling payload.
    internal static class PositionReports
    {
        private static ActualPositions.Scope ScopeOf(SeasonData d)
        {
            string save = d?.SaveName ?? d?.Career;
            if (string.IsNullOrWhiteSpace(save) || string.IsNullOrWhiteSpace(d.Club) ||
                string.IsNullOrWhiteSpace(d.Season) || d.Date == null || string.IsNullOrWhiteSpace(CareerLinks.Root)) return null;
            string generation = CareerLinks.GenOf(save, d.CareerStart);
            return new ActualPositions.Scope(CareerLinks.Root, save + generation, d.CareerStart, d.Club, d.Season,
                d.Date.Value.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture));
        }

        private static readonly object Gate = new();
        private static readonly object QueueGate = new();
        private static Task _pending = Task.CompletedTask;
        private static ActualPositions.Scope _cachedScope;
        private static ActualPositions.Game[] _cached;
        private static ActualPositions.Board _recent;

        // Queue once per fixture, after releasing VizFm's lock. Ordered even when the game advances quickly.
        internal static void Record(SeasonData d, string json)
        {
            if (DiskWrites.Forbidden || d == null || d.ArchiveMode || d.LastMatchRaw == null || json == null) return;
            var fixture = d.LastMatchRaw;
            lock (QueueGate)
            {
                var previous = _pending;
                _pending = Task.Run(async () =>
                {
                    try
                    {
                        await previous.ConfigureAwait(false);
                        var scope = ScopeOf(d);
                        if (scope == null) return;
                        var match = LiveMatch.DetailOf(fixture, scope.Club);
                        if (match == null || !match.done || match.live || match.replay == "True") return;
                        var game = ActualPositions.Capture(scope, match, json);
                        if (game == null || !ActualPositions.Append(scope, game)) return;
                        lock (Gate) { _cachedScope = null; _cached = null; _recent = null; }
                    }
                    catch (Exception) { } // A failed archive must never interrupt the match report.
                });
            }
        }

        // In-game callers use the cached Top 3 only when the players chapter opens.
        internal static ActualPositions.Board Recent(SeasonData data)
        {
            try
            {
                var scope = ScopeOf(data);
                if (scope == null) return null;
                lock (Gate)
                {
                    var history = History(scope);
                    return _recent ??= ActualPositions.Summarize(history, false, "all");
                }
            }
            catch (Exception) { return null; }
        }

        // Gate is held. Keep only the current save/day, not a cache per club or a cache per request.
        private static ActualPositions.Game[] History(ActualPositions.Scope scope)
        {
            if (scope != _cachedScope || _cached == null)
            {
                _cached = ActualPositions.Read(scope);
                _cachedScope = scope;
                _recent = null;
            }
            return _cached;
        }

        internal static string Json(string target)
        {
            const string empty = "{\"rows\":[],\"forms\":[]}";
            try
            {
                var d = LiveHub.LastSeasonData;
                if (LiveHub.NoClubJson?.StartsWith("{\"noClub\":true", StringComparison.Ordinal) == true) return empty;
                var scope = ScopeOf(d);
                if (scope == null) return empty;
                string phase = "att", form = null;
                bool season = false;
                int query = target.IndexOf('?');
                if (query >= 0)
                    foreach (var item in target.Substring(query + 1).Split('&'))
                    {
                        if (item == "range=season") season = true;
                        if (item == "phase=def") phase = "def";
                        if (item.StartsWith("form=", StringComparison.Ordinal) && item.Length > 5 && item.Length <= 120 &&
                            item.Skip(5).All(c => c == '-' || c >= '0' && c <= '9')) form = item.Substring(5);
                    }
                Task pending;
                lock (QueueGate) pending = _pending;
                // HTTP worker only. The UI never waits for a writer.
                pending.GetAwaiter().GetResult();
                ActualPositions.Game[] history;
                lock (Gate) history = History(scope);
                var board = ActualPositions.Summarize(history, season, phase, form);
                if (!ReferenceEquals(d, LiveHub.LastSeasonData) && ScopeOf(LiveHub.LastSeasonData) != scope) return empty;
                return JsonSerializer.Serialize(new
                {
                    career = (d.SaveName ?? d.Career) + "|" + (d.CareerStart ?? ""),
                    club = d.Club, season = d.Season, day = scope.Day,
                    board.form, board.forms, board.n, board.phase, board.rows
                });
            }
            catch (Exception) { return empty; }
        }
    }
}
