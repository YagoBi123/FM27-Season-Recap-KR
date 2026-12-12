using System.IO;
using System.Text.Json;
using Xunit;

namespace SeasonReview.Tests
{
    public class VizHtTests
    {
        private static GameRecord Pos(int no, string name, double x, double y)
        {
            var r = new GameRecord();
            r.Values["SquadNumber"] = no.ToString(); r.Values["Player.Name"] = name;
            r.Values["AveragePosition.XaxisData"] = x.ToString(System.Globalization.CultureInfo.InvariantCulture);
            r.Values["AveragePosition.YaxisData"] = y.ToString(System.Globalization.CultureInfo.InvariantCulture);
            return r;
        }

        [Fact]
        public void HalfTimeReadIsOffWithoutTheFlagAndOnlyAtHalfTime()
        {
            string flag = Path.Combine(Path.GetTempPath(), "viz-ht-" + System.Guid.NewGuid().ToString("N") + ".flag");
            string keep = VizFm.FlagPath;
            try
            {
                VizFm.FlagPath = flag;
                Assert.False(VizFm.HtDue("A|B|2027-01-01", "HalfTime"));   // no flag
                Assert.True(VizFm.IsHalfTime("HalfTime"));
                Assert.True(VizFm.IsHalfTime("Half Time"));
                Assert.False(VizFm.IsHalfTime("FirstHalf"));
                Assert.False(VizFm.IsHalfTime("SecondHalf"));
                Assert.False(VizFm.IsHalfTime("ExtraTimeHalf"));
                Assert.False(VizFm.IsHalfTime(null));
            }
            finally { VizFm.FlagPath = keep; }
        }

        [Fact]
        public void HalfTimeReadBuildsTheSameShapeAsThePostMatchOne()
        {
            var m = new GameRecord();
            m.Values["HomeTeam.Name"] = "Bradford City"; m.Values["AwayTeam.Name"] = "Oxford United"; m.Values["MatchTime"] = "45:00";
            m.Values["HomeHeatMap.HeatMapXResolution"] = "12"; m.Values["HomeHeatMap.HeatMapYResolution"] = "8";
            for (int v = 0; v < 3; v++)
            {
                var key = "Home:" + new[] { "CombinedPlayerData", "InPossessionPlayerData", "OutOfPossessionPlayerData" }[v];
                m.Lists[key] = new System.Collections.Generic.List<GameRecord>();
                for (int i = 1; i <= 11; i++) m.Lists[key].Add(Pos(i, "P" + i, i - 6, i * 4 - 40));
            }
            var raw = new GameRecord(); raw.Lists["Us"] = new System.Collections.Generic.List<GameRecord> { m };
            VizFm.TakeHt(raw, "Bradford City|Oxford United|2027-01-01", true, null);
            var js = VizFm.HtJson; Assert.NotNull(js);
            using var doc = JsonDocument.Parse(js);
            var root = doc.RootElement;
            Assert.Equal("45:00", root.GetProperty("min").GetString());
            Assert.True(root.GetProperty("weHome").GetBoolean());
            Assert.Equal(11, root.GetProperty("raw").GetProperty("us").GetProperty("att").GetArrayLength());
            Assert.Equal(12, root.GetProperty("raw").GetProperty("heat").GetProperty("us").GetProperty("x").GetInt32());
            Assert.Equal(0, root.GetProperty("raw").GetProperty("op").GetProperty("all").GetArrayLength());
        }
    }
}
