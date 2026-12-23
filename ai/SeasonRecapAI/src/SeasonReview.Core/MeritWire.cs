using System;
using System.Globalization;
using System.Linq;
using System.Text.Json;

namespace SeasonReview
{
    // One immutable published snapshot, never the partly built next read.
    // Constructed by the optional review request, not by the match or startup path.
    internal sealed class MeritWire
    {
        internal readonly string Stats;
        internal readonly Lazy<string> Body;
        private static readonly JsonSerializerOptions Options = new()
        {
            IncludeFields = true, PropertyNamingPolicy = JsonNamingPolicy.CamelCase
        };

        internal MeritWire(SeasonData snapshot, string stats)
        {
            Stats = stats;
            Body = new Lazy<string>(() => Serialize(snapshot, stats));
        }

        private static string Serialize(SeasonData d, string stats)
        {
            var result = SeasonMerit.For(d, stats);
            string owner = d.SaveName ?? d.Career;
            // Deliberate allowlist. Never serialize the source player, the document,
            // raw attributes, or any extra fields a later panel might add.
            return JsonSerializer.Serialize(new
            {
                career = string.IsNullOrWhiteSpace(owner) ? null : owner + "|" + (d.CareerStart ?? ""),
                club = d.Club, season = d.Season,
                gameDate = d.Date?.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture),
                played = d.Matches.Count(g => g.League && !g.Friendly),
                result.Pending,
                players = result.Players.Select(p => new
                {
                    p.Id, p.Name, p.Group, p.Grade, p.Club, p.League, p.Loan,
                    p.Score, p.Apps, p.Goals, p.Assists, p.Minutes, p.Rating,
                    p.Parts, p.Metrics, p.Reasons
                }),
                result.Shapes
            }, Options);
        }
    }
}
