using System;
using System.Text.Json;
using Xunit;

namespace SeasonReview.Tests
{
    public sealed class MeritWireTests
    {
        [Fact]
        public void LazyResponseMatchesPanelAndDoesNotSerializeSource()
        {
            var d = new SeasonData { Club = "City", Date = new DateTime(2028, 10, 27), CompetitiveMatches = 10 };
            d.Players.Add(new PlayerSeason
            {
                PersonId = 17, Name = "Forward", Minutes = 830, Position = "ST",
                Appearances = 10, AverageRating = 7.1, Goals = 3
            });
            var wire = new MeritWire(d, null);
            Assert.False(wire.Body.IsValueCreated);
            var report = SeasonMerit.For(d);
            using var doc = JsonDocument.Parse(wire.Body.Value);
            Assert.Same(wire.Body.Value, wire.Body.Value);
            var root = doc.RootElement;
            Assert.Equal("2028-10-27", root.GetProperty("gameDate").GetString());
            var row = root.GetProperty("players")[0];
            Assert.Equal("17", row.GetProperty("id").GetString());
            Assert.Equal(report.Players[0].Score.Value, row.GetProperty("score").GetInt32());
            Assert.Equal(report.Players[0].Grade, row.GetProperty("grade").GetString());
            Assert.False(row.TryGetProperty("source", out _));
            Assert.False(row.TryGetProperty("ca", out _));
            Assert.False(row.TryGetProperty("pa", out _));
            var opts = new JsonSerializerOptions { IncludeFields = true, PropertyNamingPolicy = JsonNamingPolicy.CamelCase };
            Assert.Equal(JsonSerializer.Serialize(report.Shapes, opts), root.GetProperty("shapes").GetRawText());
        }

        [Fact]
        public void UnknownLoanRecordsAreNotWrittenAsZero()
        {
            var d = new SeasonData();
            d.Players.Add(new PlayerSeason { PersonId = 21, Name = "Unknown", LoanedOut = true });
            d.Players.Add(new PlayerSeason { PersonId = 22, Name = "Unused", LoanedOut = true, LoanApps = 0, LoanGoals = 0 });
            using var doc = JsonDocument.Parse(new MeritWire(d, null).Body.Value);
            var rows = doc.RootElement.GetProperty("players");
            Assert.Equal(JsonValueKind.Null, rows[0].GetProperty("apps").ValueKind);
            Assert.Equal(JsonValueKind.Null, rows[0].GetProperty("goals").ValueKind);
            Assert.Equal(0, rows[1].GetProperty("apps").GetInt32());
            Assert.Equal(0, rows[1].GetProperty("goals").GetInt32());
            foreach (var row in rows.EnumerateArray())
                Assert.Equal(JsonValueKind.Null, row.GetProperty("score").ValueKind);
        }
    }
}
