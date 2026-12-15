using System;

namespace SeasonReview
{
    internal enum RecapMode { Season, Month, Half, History }

    // Dates are from the save, never the computer clock. A January rollover can also
    // be the midpoint: the two-week checkpoint takes precedence over the monthly default.
    internal static class RecapCalendar
    {
        internal const int MidDays = 14;

        internal static RecapMode Home(SeasonData data, int midDays, DateTime? monthNotice = null)
        {
            if (data?.Date is not DateTime day || day.Year < 2 || day.Year > 9998) return RecapMode.Season;
            if (SeasonDataBuilder.SeasonStart(data.Season) is DateTime start && start.Year < 9999)
            {
                var mid = start.AddMonths(6);
                if (day.Date >= mid && day.Date < mid.AddDays(midDays)) return RecapMode.Half;
                if (day < start.AddMonths(1)) return RecapMode.Season;
            }
            return day.Day <= 3 || monthNotice?.Date == day.Date ? RecapMode.Month : RecapMode.Season;
        }

        internal static DateTime Previous(DateTime? today) =>
            today is DateTime d && d.Year > 1 ? new DateTime(d.Year, d.Month, 1).AddMonths(-1) : default;
    }
}
