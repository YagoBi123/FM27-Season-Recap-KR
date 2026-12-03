using System.Text.Json;
using SeasonReview;
using Xunit;

namespace SeasonReview.Tests
{
    /// <summary>v5.21.1 (무한로딩): one NaN in the dashboard data must not lose the whole snapshot.</summary>
    public class LiveSnapshotJsonTests
    {
        private sealed class Row { public double a; public double? b; public float c; public double ok; }

        [Fact]
        public void NotANumber_IsWrittenAsNull()
        {
            var options = new JsonSerializerOptions { IncludeFields = true, Converters = { new LiveSnapshot.FiniteDouble(), new LiveSnapshot.FiniteFloat() } };
            string json = JsonSerializer.Serialize(new Row { a = double.NaN, b = double.PositiveInfinity, c = float.NaN, ok = 6.5 }, options);
            Assert.Equal("{\"a\":null,\"b\":null,\"c\":null,\"ok\":6.5}", json);
        }

        [Fact]
        public void WithoutTheConverter_NotANumberThrows()
        {
            Assert.ThrowsAny<System.Exception>(() => JsonSerializer.Serialize(new Row { a = double.NaN }, new JsonSerializerOptions { IncludeFields = true }));
        }
    }
}
