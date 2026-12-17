using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text.RegularExpressions;

namespace SeasonReview
{
    /// <summary>
    /// v5.15: the training read turned into the dashboard's "training" part. Every value is what the game's own
    /// training, squad and medical screens show; anything missing stays null and the dashboard leaves it out.
    /// </summary>
    internal static class TrainingRead
    {
        internal sealed class Info
        {
            public double? avg;
            public string lastWeek, lastTemplate, thisWeek, registration;
            public int? improving, regressing;
            public List<Day> week = new();
            public List<Rated> best = new(), worst = new();
            public List<Man> players = new();
        }

        internal sealed class Day
        {
            public string day, session, opponent;
            public bool today, past;
        }

        internal sealed class Rated
        {
            public string name;
            public uint? id;
            public double? rating;
        }

        internal sealed class Man
        {
            public string team;
            public bool? staff; // individual training run by a youth/reserve coach (FM asks before the manager takes over)
            public string name, loadText, workload, recent, position, role, focus, intensity, progress;
            public string sharpText, matchLoadText, morale, homeGrown, homeGrownDue, clubTrained;
            public string injury, injuryBlocks, intReturn;
            public uint? id;
            public int? age, load, improve, restDays, sharp, fatigue, matchLoad, workloadNum, returnDays, returnMinutes;
            public double? rating;
            public bool? injured, holiday, weakFoot;
        }

        // yu5-training-pro: the report only needs the already captured day rows.
        internal static void FillWeek(GameRecord team, List<Day> week)
        {
            foreach (var d in team.Items(SeasonSpec.TrainingWeek))
            {
                var day = new Day
                {
                    day = Text(d.Get("DayOfTheWeek")), session = Text(d.Get("FMCCurrentDayTrainingType")),
                    opponent = Text(d.Get("OppositionTeam.Name")), today = Bool(d.Get("IsCurrentDay")) == true, past = Bool(d.Get("HasDayPassed")) == true,
                };
                if (day.day != null || day.session != null) week.Add(day);
            }
        }

        public static Info Build(GameRecord team, List<GameRecord> youth = null)
        {
            if (team == null && (youth == null || youth.Count == 0)) return null;
            team ??= new GameRecord();
            var info = new Info
            {
                avg = Rating(team.Get("TeamTraining.AverageTrainingRating")),
                lastWeek = Text(team.Get("TeamTraining.LastWeekTrainingCategoryName")),
                lastTemplate = Text(team.Get("TeamTraining.LastWeekTrainingTemplateName")),
                thisWeek = Text(team.Get("TeamTraining.CurrentWeekTraining")),
                improving = Int(team.Get("TeamTraining.IndividualTrainingOverview.PlayerImprovementCount")),
                regressing = Int(team.Get("TeamTraining.IndividualTrainingOverview.PlayerRegressionCount")),
                registration = Text(team.Get("SquadRegistrationRulesCompliance")),
            };
            FillWeek(team, info.week);
            foreach (var (key, list) in new[] { (SeasonSpec.TrainingBest, info.best), (SeasonSpec.TrainingWorst, info.worst) })
                foreach (var r in team.Items(key))
                {
                    var name = Text(r.Get("TrainingPerson.Name"));
                    if (name != null) list.Add(new Rated { name = name, id = UInt(r.Get("TrainingPerson.UniqueId")), rating = Rating(r.Get("TrainingRatingAndColour.TrainingRating")) });
                }
            var rows = team.Items(SeasonSpec.TrainingPlayers).Select(p => (p, (string)null)).ToList();
            foreach (var y in youth ?? new List<GameRecord>())
                rows.AddRange(y.Items(SeasonSpec.TrainingPlayers).Select(p => (p, Text(y.Get("Name")))));
            var seen = new HashSet<string>(StringComparer.Ordinal);
            foreach (var (p, teamName) in rows)
            {
                var name = Text(p.Get("Name"));
                if (name == null || !seen.Add(name)) continue;
                string pos = Text(p.Get("PlayerTraining.TrainingPosition.NewPositionString"));
                info.players.Add(new Man
                {
                    team = teamName, name = name, id = UInt(p.Get("UniqueId")), age = Int(p.Get("Age")),
                    rating = Rating(p.Get("PlayerTraining.TrainingRating")),
                    load = Int(p.Get("PlayerTraining.Load")), loadText = Text(p.Get("PlayerTraining.LoadDetail")),
                    workload = Text(p.Get("PlayerTraining.Workload")), recent = Text(p.Get("PlayerTraining.RecentChanges")),
                    improve = Int(p.Get("PlayerTraining.ImprovementOverall")), weakFoot = Bool(p.Get("PlayerTraining.IsTrainingWeakerFoot")),
                    position = pos, role = Text(p.Get("PlayerTraining.TrainingPosition.NewPositionAndRole")),
                    focus = Text(p.Get("PlayerTraining.AdditionalFocus.IndividualTrainingType.Name")),
                    staff = Bool(p.Get("PlayerTraining.AdditionalFocus.HumanControlled")) is bool hc ? !hc : (bool?)null,
                    intensity = Text(p.Get("PlayerTraining.TrainingIntensityOrRest.IndividualTrainingIntensity")),
                    restDays = Int(p.Get("PlayerTraining.TrainingIntensityOrRest.RestDaysRemaining")),
                    progress = Text(p.Get("PlayerTraining.ProgressReport.ProgressionSummary")),
                    sharp = Int(p.Get("Sharpness")), sharpText = Text(p.Get("SharpnessStatusDescription")),
                    fatigue = Int(p.Get("Fatigue")), matchLoad = Int(p.Get("MatchLoad")), matchLoadText = Text(p.Get("MatchLoadDescription")),
                    workloadNum = Int(p.Get("MatchWorkload")),
                    morale = Text(p.Get("MoraleString")) ?? Text(p.Get("Morale")),
                    homeGrown = Text(p.Get("HomeGrownStatusText")), homeGrownDue = Text(p.Get("HomeGrownDueDateString")),
                    clubTrained = Text(p.Get("PlayerClubsTrainedAtProgress")),
                    injured = Bool(p.Get("IsInjured")), injuryBlocks = Text(p.Get("InjuryPreventingTraining")),
                    injury = Text(p.Get("CurrentInjury.InjuryDescription")), returnDays = Int(p.Get("CurrentInjury.InjuryReturnDays")),
                    returnMinutes = Int(p.Get("CurrentInjury.InjuryReturnMinutesRecommendedForNextMatch"))
                        ?? Int(p.Get("LastInjury.InjuryReturnMinutesRecommendedForNextMatch")),
                    holiday = Bool(p.Get("IsOnHoliday")), intReturn = GameText.TryParseGameDate(p.Get("InternationalReturnDate"), out var irD) ? irD.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture) : Text(p.Get("InternationalReturnDate")),   // intret-v1 (PC 12-09: the raw "GameDate { Data1 = … }" reached the page)
                });
            }
            bool any = info.avg != null || info.week.Count > 0 || info.best.Count > 0 ||
                info.players.Any(m => m.rating != null || m.sharp != null || m.position != null || m.homeGrown != null);
            return any ? info : null;
        }

        private static string Text(string raw)
        {
            // Names come with the game's link prefix (an encoded blob before the text); the shared reader strips it.
            var text = SeasonDataBuilder.Text(raw);
            // "-" and "없음"/"None" are the game's way of saying nothing is set.
            return text == null || text == "-" || text == "없음" || text.Equals("None", StringComparison.OrdinalIgnoreCase) ? null : text;
        }

        private static bool? Bool(string raw) =>
            raw == null ? null : raw.Equals("true", StringComparison.OrdinalIgnoreCase) || raw == "1" ? true :
            raw.Equals("false", StringComparison.OrdinalIgnoreCase) || raw == "0" ? false : null;

        private static double? Number(string raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return null;
            var m = Regex.Match(raw, @"-?\d+(?:[.,]\d+)?");
            return m.Success && double.TryParse(m.Value.Replace(',', '.'), NumberStyles.Float, CultureInfo.InvariantCulture, out var v) ? v : null;
        }

        private static int? Int(string raw) => Number(raw) is double v ? (int)Math.Round(v) : null;

        private static uint? UInt(string raw) => Number(raw) is double v && v > 0 ? (uint)v : null;

        /// <summary>A training rating on the game's 0-10 scale (some views give it times 100); null outside it.</summary>
        private static double? Rating(string raw)
        {
            if (Number(raw) is not double v || v <= 0) return null;
            if (v > 10 && v <= 1000) v /= 100.0;
            return v <= 10 ? Math.Round(v, 2) : null;
        }
    }
}
