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
            // A delivered monthly notice is an explicit invitation for that day.
            if (monthNotice?.Date == day.Date) return RecapMode.Month;
            if (SeasonDataBuilder.SeasonStart(data.Season) is DateTime start && start.Year < 9999)
            {
                var mid = start.AddMonths(6);
                if (day.Date >= mid.AddDays(-MidRecap.Lead) && day.Date < mid.AddDays(midDays)) return RecapMode.Half;
                if (day < start.AddMonths(1)) return RecapMode.Season;
            }
            return day.Day <= 3 ? RecapMode.Month : RecapMode.Season;
        }

        internal static bool SameCheckpoint(SeasonData data, DateTime headerDay, string key) =>
            data?.Date is DateTime day && day.Date == headerDay.Date &&
            Home(data, MidDays) == RecapMode.Half &&
            string.Join("|", MonthReadPlan.SaveOf(data), data.Club ?? "-", data.Division ?? "-",
                data.Season ?? "-", "midseason") == key;

        // rcu-r1b (PC 12-16: 11/30 opened October): the first three days show the month that just ended,
        // later days the running month.
        internal static DateTime Previous(DateTime? today) =>
            today is DateTime d && d.Year > 1
                ? new DateTime(d.Year, d.Month, 1).AddMonths(d.Day <= 3 ? -1 : 0) : default;
    }
}
