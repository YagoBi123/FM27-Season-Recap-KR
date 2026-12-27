using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text.Json;

namespace SeasonReview
{
    /// <summary>
    /// mid-look-v1 (jacob 12-27 "전부 만들기"): what the page's own match archive knows and FM's fixture list does not: the minute of every
    /// goal, expected goals, shots, and the name of a goal picture. The page posts this season's matches once when it opens and again after
    /// a match (POST /api/recap/book, app.js midBookTick). Any thread, System only; the newest post replaces the last. Nothing posted = the
    /// half-season recap shows its ordinary centre.
    /// </summary>
    internal static class MidBook
    {
        internal const int MaxBodyBytes = 96 * 1024;
        private const int MaxGames = 80, MaxGoals = 24;

        internal sealed class Goal { internal int Min; internal string At = "", Who = ""; internal bool Us; }
        internal sealed class Game
        {
            internal DateTime Date; internal bool Home; internal int For, Against; internal double? Xg, Xa; internal int? Shots, Faced;
            internal Goal[] Goals = Array.Empty<Goal>(); internal string Photo;
            /// <summary>Every goal of the score is there with its minute.</summary>
            internal bool Full;
        }
        internal sealed class Book { internal string Club; internal Game[] Games; }

        private static volatile Book _book;
        internal static Book Now => _book;

        internal static bool Receive(string body)
        {
            try
            {
                using var doc = JsonDocument.Parse(body, new JsonDocumentOptions { MaxDepth = 8 });
                var root = doc.RootElement;
                if (root.ValueKind != JsonValueKind.Object || Text(root, "club", 80) is not { Length: > 0 } club) return false;
                if (!root.TryGetProperty("m", out var rows) || rows.ValueKind != JsonValueKind.Array) return false;
                var games = new List<Game>();
                foreach (var row in rows.EnumerateArray())
                {
                    if (games.Count >= MaxGames) break;
                    if (row.ValueKind != JsonValueKind.Object || !DateTime.TryParseExact(Text(row, "d", 10), "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var day)) continue;
                    if (Number(row, "gf") is not double gf || Number(row, "ga") is not double ga || gf is < 0 or > 40 || ga is < 0 or > 40) continue;
                    var game = new Game { Date = day, Home = Number(row, "h") == 1, For = (int)gf, Against = (int)ga, Xg = Within(Number(row, "xg"), 20), Xa = Within(Number(row, "xa"), 20),
                        Shots = (int?)Within(Number(row, "sh"), 120), Faced = (int?)Within(Number(row, "sa"), 120), Photo = Text(row, "p", 64) };
                    if (row.TryGetProperty("ev", out var goals) && goals.ValueKind == JsonValueKind.Array)
                    {
                        var list = new List<Goal>(); int us = 0, them = 0; bool timed = true;
                        foreach (var e in goals.EnumerateArray())
                        {
                            if (list.Count >= MaxGoals || e.ValueKind != JsonValueKind.Object || Number(e, "t") is not double min) continue;
                            var goal = new Goal { Min = (int)Math.Clamp(min, 0, 130), At = Text(e, "at", 8) ?? "", Who = Text(e, "w", 60) ?? "", Us = Number(e, "u") == 1 };
                            if (goal.Us) us++; else them++; timed &= goal.Min > 0; list.Add(goal);
                        }
                        game.Goals = list.ToArray(); game.Full = timed && us == game.For && them == game.Against;
                    }
                    games.Add(game);
                }
                _book = new Book { Club = club, Games = games.ToArray() };
                return true;
            }
            catch (Exception e) when (e is JsonException or InvalidOperationException or FormatException or OverflowException) { return false; }
        }

        private static string Text(JsonElement at, string name, int most) =>
            at.TryGetProperty(name, out var v) && v.ValueKind == JsonValueKind.String && v.GetString() is { } s ? s.Length > most ? s.Substring(0, most) : s : null;
        private static double? Number(JsonElement at, string name) => at.TryGetProperty(name, out var v) && v.ValueKind == JsonValueKind.Number && v.TryGetDouble(out double n) && double.IsFinite(n) ? n : null;
        private static double? Within(double? v, double most) => v is >= 0 && v <= most ? v : null;

        /// <summary>The league match of that day, side and score; the page and FM must agree on all three.</summary>
        internal static Game Find(string club, MatchResult m)
        {
            var book = _book; if (book == null || m?.Date is not DateTime day || !string.Equals(book.Club, club, StringComparison.OrdinalIgnoreCase)) return null;
            foreach (var g in book.Games) if (g.Date == day.Date && g.Home == m.Home && g.For == m.GoalsFor && g.Against == m.GoalsAgainst) return g;
            return null;
        }

        /// <summary>Ahead (1), level (0) or behind (-1) in each of the ninety minutes; null when a goal's minute is not known.</summary>
        internal static sbyte[] Minutes(Game g)
        {
            if (g is not { Full: true }) return null;
            var all = new sbyte[90]; int lead = 0, k = 0; var goals = (Goal[])g.Goals.Clone(); Array.Sort(goals, (a, b) => a.Min.CompareTo(b.Min));
            for (int t = 1; t <= 90; t++) { while (k < goals.Length && Math.Min(90, goals[k].Min) <= t) lead += goals[k++].Us ? 1 : -1; all[t - 1] = (sbyte)Math.Sign(lead); }
            return all;
        }
    }
}
