using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace SeasonReview
{
    internal sealed class FinanceSnapshot
    {
        public double? Income { get; set; }
        public double? Expenditure { get; set; }
        public Dictionary<string, double> IncomeCategories { get; set; }
        public Dictionary<string, double> ExpenditureCategories { get; set; }
    }

    internal static class FinanceHistory
    {
        public static void ReadPrevious(SeasonData data, string directory, Action<string> warn)
        {
            var path = SnapshotPath(data, directory, PreviousSeason(data.Season));
            if (path == null || !File.Exists(path)) return;
            try
            {
                using var stream = File.OpenRead(path);
                var previous = JsonSerializer.Deserialize<FinanceSnapshot>(stream);
                if (previous == null) return;
                data.PreviousIncome ??= previous.Income;
                data.PreviousExpenditure ??= previous.Expenditure;
                data.PreviousIncomeByCategory = previous.IncomeCategories;
                data.PreviousExpenditureByCategory = previous.ExpenditureCategories;
            }
            catch (Exception e) when (e is IOException || e is UnauthorizedAccessException || e is JsonException)
            {
                warn($"Prior season finances could not be read: {e.Message}");
            }
        }

        /// <returns>False only when there was something to save and it could not be written.</returns>
        public static bool SaveCompleted(SeasonData data, string directory, Action<string> warn)
        {
            if (!data.SeasonComplete || data.Unavailable.Contains("finances")) return true;
            var path = SnapshotPath(data, directory, data.Season);
            if (path == null || (data.Income == null && data.Expenditure == null)) return true;
            DiskWrites.Demand("season finance history");
            string temporary = path + "." + Guid.NewGuid().ToString("N") + ".tmp";
            try
            {
                Directory.CreateDirectory(Path.GetDirectoryName(path));
                var snapshot = new FinanceSnapshot
                {
                    Income = data.Income,
                    Expenditure = data.Expenditure,
                    IncomeCategories = Categories(data.IncomeBreakdown),
                    ExpenditureCategories = Categories(data.ExpenditureBreakdown),
                };
                using (var stream = File.Create(temporary)) JsonSerializer.Serialize(stream, snapshot);
                File.Move(temporary, path, overwrite: true);
                return true;
            }
            catch (Exception e) when (e is IOException || e is UnauthorizedAccessException)
            {
                warn($"Season finance history could not be saved: {e.Message}");
                return false;
            }
            finally
            {
                try { File.Delete(temporary); }
                catch (IOException) { }
                catch (UnauthorizedAccessException) { }
            }
        }

        private static Dictionary<string, double> Categories(List<(string Name, double? Amount, string Display)> categories) =>
            categories.Where(row => row.Name != null && row.Amount is double value && double.IsFinite(value))
                .GroupBy(row => row.Name).Where(group => group.Count() == 1)
                .ToDictionary(group => group.Key, group => group.Single().Amount.Value);

        private static string SnapshotPath(SeasonData data, string directory, string season)
        {
            if (data.Career == null || data.CareerStart == null || data.Club == null || season == null) return null;
            var identity = JsonSerializer.Serialize(new[] { data.Career, data.CareerStart, data.Club, season });
            var hash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(identity)));
            return Path.Combine(directory, "finance-history", hash + ".json");
        }

        internal static string PreviousSeason(string season)
        {
            var match = Regex.Match(season ?? "", @"^([0-9]{4})(?:/([0-9]{4}|[0-9]{2}))?$");
            if (!match.Success) return null;
            var start = int.Parse(match.Groups[1].Value, CultureInfo.InvariantCulture) - 1;
            if (start < 1) return null;
            var prefix = start.ToString("D4", CultureInfo.InvariantCulture);
            string suffix = match.Groups[2].Value;
            if (suffix.Length == 0) return prefix;
            int end = int.Parse(suffix, CultureInfo.InvariantCulture);
            end = suffix.Length == 2 ? (end + 99) % 100 : end - 1;
            return prefix + "/" + end.ToString(suffix.Length == 2 ? "D2" : "D4", CultureInfo.InvariantCulture);
        }
    }
}
