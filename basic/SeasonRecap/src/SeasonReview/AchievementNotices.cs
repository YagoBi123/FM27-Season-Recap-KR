using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;

namespace SeasonReview
{
    internal sealed record ToastBadge(string Name, string Detail, BadgeTier Tier, string TierLabel);

    /// <summary>A corner notice for newly earned achievements: up to three of them and a count of the rest.</summary>
    internal sealed record AchievementToast(string Title, string More, string Hint, List<ToastBadge> Badges)
    {
        public int Count { get; init; }
    }

    /// <summary>
    /// Achievements already announced, per career, club and season key, with the tier announced,
    /// so each is shown once (and again only at a higher tier). One line per achievement:
    /// key TAB id TAB tier. A missing or unreadable file only means notices may repeat.
    /// </summary>
    internal sealed class AchievementNotices
    {
        private readonly string _path;
        private readonly Dictionary<string, int> _known = new(StringComparer.Ordinal);
        private bool _dirty;

        public AchievementNotices(string path)
        {
            _path = path;
            try
            {
                if (!File.Exists(path)) return;
                foreach (var line in File.ReadAllLines(path))
                {
                    var parts = line.Split('\t');
                    if (parts.Length == 3 && int.TryParse(parts[2], out int tier))
                        _known[parts[0] + "\t" + parts[1]] = tier;
                }
            }
            catch (Exception) { _known.Clear(); }
        }

        public bool IsNew(string key, string id, int tier) =>
            !_known.TryGetValue(key + "\t" + id, out int shown) || tier > shown;

        public void Remember(string key, string id, int tier)
        {
            _known[key + "\t" + id] = tier;
            _dirty = true;
        }

        public void Save(Action<string> warn)
        {
            if (!_dirty) return;
            try
            {
                File.WriteAllLines(_path, _known.OrderBy(entry => entry.Key, StringComparer.Ordinal)
                    .Select(entry => entry.Key + "\t" + entry.Value.ToString(System.Globalization.CultureInfo.InvariantCulture)));
                _dirty = false;
            }
            catch (Exception e) { warn?.Invoke("Could not save the achievement notices: " + e.Message); }
        }
    }
}
