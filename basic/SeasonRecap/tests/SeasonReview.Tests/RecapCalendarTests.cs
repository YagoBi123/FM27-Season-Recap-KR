using System;
using Xunit;

namespace SeasonReview.Tests
{
    public class RecapCalendarTests
    {
        [Fact]
        public void UsesSaveCalendarAndPrefersCheckpointOverMonth()
        {
            var d = new SeasonData { Season = "2027/28" };
            Assert.Equal(RecapMode.Season, RecapCalendar.Home(d, 14));
            d.Date = new DateTime(2027, 7, 1);
            Assert.Equal(RecapMode.Season, RecapCalendar.Home(d, 14));
            d.Date = new DateTime(2027, 12, 2);
            Assert.Equal(RecapMode.Month, RecapCalendar.Home(d, 14));
            Assert.Equal(new DateTime(2027, 11, 1), RecapCalendar.Previous(d.Date));
            d.Date = new DateTime(2028, 1, 1);
            Assert.Equal(RecapMode.Half, RecapCalendar.Home(d, 14));
            Assert.Equal(new DateTime(2027, 12, 1), RecapCalendar.Previous(d.Date));
            d.Date = new DateTime(2028, 1, 14);
            Assert.Equal(RecapMode.Half, RecapCalendar.Home(d, 14));
            d.Date = new DateTime(2028, 1, 15);
            Assert.Equal(RecapMode.Season, RecapCalendar.Home(d, 14));
            d.Season = "2028";
            d.Date = new DateTime(2028, 7, 11);
            Assert.Equal(RecapMode.Half, RecapCalendar.Home(d, 14));
            d.Date = new DateTime(2028, 8, 6);
            Assert.Equal(RecapMode.Month, RecapCalendar.Home(d, 14, d.Date));
            Assert.Equal(RecapMode.Season, RecapCalendar.Home(d, 14, d.Date.Value.AddDays(-1)));
        }
    }
}
