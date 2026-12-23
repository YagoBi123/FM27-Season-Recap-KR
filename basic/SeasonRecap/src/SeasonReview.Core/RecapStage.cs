using System;
using System.Collections.Generic;
using System.IO;
using System.Text.RegularExpressions;

namespace SeasonReview
{
    // The competition actually played is the source. Finishing in a promotion spot
    // does not move a report into next year's division. No new game fields are read.
    internal static class RecapStage
    {
        internal const string Scrap = "scrap", Office = "office", Digital = "digital";

        internal static string ForLevel(int level) =>
            level >= 4 ? Scrap : level >= 2 ? Office : level == 1 ? Digital : null;

        // Same aliases as recapVenue in app.js, including snapshots predating the setting.
        // Leave unrecognised competitions out of the trail. Their view keeps its original palette.
        internal static string FromDivision(string division)
        {
            if (string.IsNullOrWhiteSpace(division) || division.Length > 200) return null;
            string key = Regex.Replace(division.ToLowerInvariant(), @"[\s.·_-]", "");
            var tier = Regex.Match(key, @"(?<![0-9])([1-9][0-9]?)부(?:리그)?(?:$|[()])");
            if (tier.Success && int.TryParse(tier.Groups[1].Value, out int n)) return ForLevel(n);
            key = Regex.Replace(key, @"^(?:잉글랜드|잉글리시|english)?(?:스카이벳|스카이베트|skybet|vanarama|바나라마|efl)?", "");
            return key switch
            {
                "리그투" or "leaguetwo" or "내셔널리그" or "내셔널리그북부" or "내셔널리그남부" or
                "내셔널리그노스" or "내셔널리그사우스" or "nationalleague" or "nationalleaguenorth" or
                "nationalleaguesouth" or "k4리그" or "k4league" or "세리에d" or "seried" or
                "regionalliga" or "레기오날리가" or "segundafederación" => Scrap,
                "챔피언십" or "챔피언쉽" or "championship" or "리그원" or "leagueone" or
                "k리그2" or "kleague2" or "k3리그" or "k3league" or "j2리그" or "j2league" or
                "j3리그" or "j3league" or "2분데스리가" or "2bundesliga" or "3liga" or "3리가" or
                "세리에b" or "serieb" or "세리에c" or "seriec" or "리그되" or "ligue2" or
                "championnatnational" or "세군다디비시온" or "laliga2" or "segundadivisión" or
                "primerafederación" or "eerstedivisie" => Office,
                "프리미어리그" or "premierleague" or "epl" or "k리그1" or "kleague1" or
                "j1리그" or "j1league" or "분데스리가" or "bundesliga" or "세리에a" or "seriea" or
                "리그앙" or "ligue1" or "라리가" or "laliga" or "eredivisie" or "에레디비시" or
                "mls" or "scottishpremiership" or "스코티시프리미어십" or "primeiraliga" => Digital,
                _ => null
            };
        }

        internal static string Trail(SeasonData data, bool ko = true)
        {
            if (data == null) return null;
            var steps = new List<string>();
            string last = null;
            void Add(string division)
            {
                string stage = FromDivision(division);
                if (stage == null || stage == last) return;
                last = stage;
                steps.Add(stage == Scrap ? (ko ? "스크랩" : "Scrapbook") :
                    stage == Office ? (ko ? "사무실" : "Office") : (ko ? "디지털" : "Digital"));
            }
            // SeasonHistory.ReadJournal supplies prior seasons, oldest first.
            foreach (var row in data.CareerJournal)
                if (row?.Season != null && string.CompareOrdinal(row.Season, data.Season) < 0) Add(row.Division);
            Add(data.Division);
            return steps.Count == 0 ? null : string.Join(" → ", steps);
        }

        // A single app preference, independent of careers and the in-game graphics master switch.
        // Only the explicit web setting request writes. Reads are cached and use Core/System only.
        private static readonly object Gate = new();
        private static bool? _automatic;
        private static string Config => string.IsNullOrEmpty(InFmCfg.ConfigFolder) ? null :
            Path.Combine(InFmCfg.ConfigFolder, "yagobi-recap-stage.txt");

        internal static bool Automatic
        {
            get
            {
                lock (Gate)
                {
                    if (_automatic.HasValue) return _automatic.Value;
                    string path = Config;
                    if (path == null) return true;
                    try { _automatic = !File.Exists(path) || File.ReadAllText(path).Trim() != "digital"; }
                    catch (Exception e) when (e is IOException or UnauthorizedAccessException) { return true; }
                    return _automatic.Value;
                }
            }
        }

        internal static bool SetAutomatic(bool on)
        {
            lock (Gate)
            {
                string path = Config;
                if (path == null || DiskWrites.Forbidden) return false;
                try
                {
                    DiskWrites.Demand("recap stage preference");
                    File.WriteAllText(path + ".tmp", on ? "auto" : "digital");
                    File.Move(path + ".tmp", path, true);
                    _automatic = on;
                    return true;
                }
                catch (Exception e) when (e is IOException or UnauthorizedAccessException) { return false; }
            }
        }
    }
}
