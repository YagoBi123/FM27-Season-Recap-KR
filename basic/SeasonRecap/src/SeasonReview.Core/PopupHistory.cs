using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;

namespace SeasonReview
{
    // Popup delivery follows the loaded timeline. The season archive has its own permanent index.
    internal sealed class PopupHistory
    {
        private readonly string _path;
        private readonly Dictionary<string, DateTime?> _shown = new(StringComparer.Ordinal);

        public PopupHistory(string path)
        {
            _path = path;
            if (!File.Exists(path)) return;
            foreach (var line in File.ReadLines(path, Encoding.UTF8))
            {
                if (string.IsNullOrWhiteSpace(line) || line.StartsWith("#", StringComparison.Ordinal)) continue;
                int tab = line.IndexOf('\t');
                if (tab >= 0 && DateTime.TryParseExact(line.Substring(0, tab), "yyyy-MM-dd",
                    CultureInfo.InvariantCulture, DateTimeStyles.None, out var date))
                    _shown[SeasonEnd.NormaliseKey(line.Substring(tab + 1))] = date;
                else
                    _shown[SeasonEnd.NormaliseKey(line)] = null; // v0.5.3 and earlier
            }
        }

        public bool Contains(string key) => _shown.ContainsKey(SeasonEnd.NormaliseKey(key));

        // Called with the bound date and identity of the same save, never the screen's cached date.
        public bool Rearm(string key, DateTime date, DateTime due)
        {
            key = SeasonEnd.NormaliseKey(key);
            if (!_shown.TryGetValue(key, out var previous) || date > due || (date == due && previous.HasValue))
                return false;

            DiskWrites.Demand("the popup history");
            _shown.Remove(key);
            Save();
            return true;
        }

        public void Confirm(string key, DateTime date)
        {
            DiskWrites.Demand("the popup history");
            _shown[SeasonEnd.NormaliseKey(key)] = date.Date;
            Save();
        }

        private void Save()
        {
            var lines = _shown.OrderBy(pair => pair.Key, StringComparer.Ordinal).Select(pair =>
                pair.Value is DateTime day ? day.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture) + "\t" + pair.Key : pair.Key);
            Directory.CreateDirectory(Path.GetDirectoryName(_path) ?? ".");
            string temporary = _path + "." + Guid.NewGuid().ToString("N") + ".tmp";
            try
            {
                File.WriteAllLines(temporary, lines, new UTF8Encoding(false));
                File.Move(temporary, _path, overwrite: true);
            }
            finally { if (File.Exists(temporary)) File.Delete(temporary); }
        }
    }
}
