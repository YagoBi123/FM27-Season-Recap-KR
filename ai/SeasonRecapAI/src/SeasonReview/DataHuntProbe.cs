using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;

namespace SeasonReview
{
    /// <summary>
    /// TEST BUILD ONLY (jacob 12-07 22:34 KST "추천 4개 다", thread 'FM 안에 숨은 쓸 만한 데이터 찾기'). Strictly read-only.
    /// Question it answers: are FM's analysis values (next-match expectations, weather, per-match board/fan grades, shot map,
    /// xG story, possession by third, opposition report, tactical familiarity) filled in WITHOUT opening those FM screens?
    /// When BepInEx\SeasonReview\probe-datahunt.flag appears (outside a match, FM idle), one ordinary 야고비 read runs
    /// (the same GameReader the dashboard uses: private holder nodes + context values, nothing sent to FM, nothing set on
    /// FM's own nodes), writes probe-datahunt-&lt;n&gt;.txt and deletes the flag. Hidden values stay skipped by the reader.
    /// </summary>
    internal static class DataHuntProbe
    {
        private static int _n;
        private static DateTime _nextLook;

        public static string Dir => Path.Combine(BepInEx.Paths.BepInExRootPath, "SeasonReview");

        /// <summary>Checked at most every 2 s; true once when the flag is there (the flag is removed).</summary>
        public static bool Wanted()
        {
            var now = DateTime.UtcNow;
            if (now < _nextLook) return false;
            _nextLook = now.AddSeconds(2);
            try
            {
                var flag = Path.Combine(Dir, "probe-datahunt.flag");
                if (!File.Exists(flag)) return false;
                File.Delete(flag);
                return true;
            }
            catch (Exception) { return false; }
        }

        private static readonly string[] Zones =
        {
            "LocationSixYardBox", "LocationPenaltyBoxNearSpot", "LocationPenaltyBoxLeftClose", "LocationPenaltyBoxRightClose",
            "LocationPenaltyBoxLeftCorner", "LocationPenaltyBoxRightCorner", "LocationOutsideBoxLeftCentral", "LocationOutsideBoxRightCentral",
            "LocationOutsideBoxFarFromGoal", "LocationOutsideBoxWideLeft", "LocationOutsideBoxWideRight",
            "LocationOutsideBoxLeftCornerFlag", "LocationOutsideBoxRightCornerFlag",
        };

        private static IEnumerable<string> Shots(string map)
        {
            foreach (var v in new[] { "Goals", "ExpectedGoals", "ShotAttempts", "ShotsOnTarget", "ShotsBlocked", "ShotsMissed", "ShotsSaved", "PerformanceSummaryState", "TimeFrame" })
                yield return map + "." + v;
            foreach (var t in new[] { "WithFeetShotType", "WithHeadShotType", "SetPieceShotType" })
                yield return map + "." + t + ".SubjectStatValue";
            foreach (var z in Zones)
            {
                yield return map + ".ShotLocationPitch." + z + ".SubjectStatValue";
                yield return map + ".ShotLocationPitch." + z + ".XgValue";
            }
        }

        private static IEnumerable<string> Score(string p)
        {
            yield return p; yield return p + ".MinValue"; yield return p + ".MaxValue"; yield return p + ".UsesRange";
            yield return p + ".OverallEffectiveness"; yield return p + ".OverallEffectiveness.MinValue"; yield return p + ".OverallEffectiveness.MaxValue";
            yield return p + ".OverallEffectiveness.UsesRange";
        }

        private static readonly string[] Areas =
        {
            "BuildUpStrategy", "ChanceCreation", "InPossessionShape", "OutOfPossessionShape", "LineOfEngagement", "PassingStyle", "PressingIntensity", "PressingTrap",
        };

        public static Spec Build()
        {
            var asDelivered = new Spec();
            // Our team, with the contexts FM's screens pass: team = us, human = the manager, TeamRequestingReport = us
            // (the opposition report is asked "as requested by" our team). Value paths below inherit these contexts.
            var us = new Spec().Context("team", Spec.Self).Context("human", Spec.Human).Context("TeamRequestingReport", Spec.Self)
                .Value("Name", "NextFixture.FixtureDate", "NextFixture.HomeTeam.Name", "NextFixture.AwayTeam.Name", "NextFixture.Competition.Name",
                    "LastFixture.FixtureDate", "LastFixture.HomeTeam.Name", "LastFixture.AwayTeam.Name", "LastFixture.HomeScore", "LastFixture.AwayScore",
                    "LastFixture.HomeExpectedGoals", "LastFixture.AwayExpectedGoals");

            // ── ④ 경기 전후 분위기 ──
            foreach (var fx in new[] { "NextFixture", "LastFixture" })
                us.Value(fx + ".UpcomingMatchOpinion.BoardExpectedResult", fx + ".UpcomingMatchOpinion.SupporterExpectedResult")
                  .List(fx + ".UpcomingMatchOpinion.BoardExpectationsList", asDelivered, 8, fx + ":BoardExpectations")
                  .List(fx + ".UpcomingMatchOpinion.SupporterExpectationsList", asDelivered, 8, fx + ":SupporterExpectations");
            us.Value("NextFixture.Weather.WeatherType", "NextFixture.Weather.WeatherDescriptionString", "NextFixture.Weather.WeatherTemperature",
                "NextFixture.Weather.WeatherTemperatureType", "NextFixture.Weather.WeatherWind", "NextFixture.Weather.WeatherWindDescriptionString",
                "NextFixture.Weather.WeatherPrecipitation", "NextFixture.Weather.WeatherPrecipitationIntensity", "NextFixture.Weather.WeatherForecast");
            us.List("TeamConfidence.MatchConfidenceFixtureList", new Spec().Value("FixtureDate", "Result", "ResultType", "BoardMatchGrade", "BoardMatchString",
                "SupporterMatchGrade", "SupporterMatchString", "HomeTeam.Name", "AwayTeam.Name", "HomeScore", "AwayScore"), 8, "MatchConfidenceFixtureList");
            us.List("TeamConfidence.MatchConfidenceShortList", asDelivered, 8, "MatchConfidenceShortList");
            us.Value("TeamConfidence.BoardMatchGrade", "TeamConfidence.SupporterMatchGrade", "TeamConfidence.BoardMatchString", "TeamConfidence.SupporterMatchString");

            // ── ① 경기 끝 FM 분석 (last match, no screen opened) ──
            us.Value(Shots("LastFixture.HomeShotMap").Concat(Shots("LastFixture.AwayShotMap")).ToArray());
            foreach (var side in new[] { "HomeTeamActionZonesData", "AwayTeamActionZonesData" })
                us.Value("LastFixture.ActionZonesVisualisation." + side + ".DefensiveThirdPossession", "LastFixture.ActionZonesVisualisation." + side + ".MiddleThirdPossession",
                    "LastFixture.ActionZonesVisualisation." + side + ".FinalThirdPossession");
            foreach (var pm in new[] { "LastFixture.HomePassMap", "LastFixture.AwayPassMap" })
                us.Value(pm + ".PassCompletionData.DefensiveThirdPassesCompleted", pm + ".PassCompletionData.MiddleThirdPassesCompleted",
                    pm + ".PassCompletionData.FinalThirdPassesCompleted", pm + ".PassCompletionData.PassCompleted");
            us.Value("LastMatchAnalysis.IsValid", "LastMatchAnalysis.PerformanceSummary", "LastMatchAnalysis.XgStoryVisual.XgValue",
                "LastMatchAnalysis.XgStoryVisual.MaxStatValue", "LastMatchAnalysis.XgStoryVisual.MatchScore", "LastMatchAnalysis.XgStoryVisual.MatchMaximumTimeSlice",
                "LastMatchAnalysis.ShotMapVisualisation.ShotAttempts", "LastMatchAnalysis.ShotMapVisualisation.ExpectedGoals");
            var xgPoint = new Spec().Value("MatchCurrentTimeSlice", "XgValue", "PreXgValue", "OppositionXgValue", "Goal", "OwnGoal", "MatchHomeScore", "MatchAwayScore");
            us.List("LastMatchAnalysis.XgStoryVisual.SubjectRecordList", xgPoint, 60, "XgStorySubject");
            us.List("LastMatchAnalysis.XgStoryVisual.ComparisionRecordList", xgPoint, 60, "XgStoryComparison");
            us.List("LastFixture.PostMatchAnalysisKeyFindings", new Spec().Value("AnalysisPointCategory", "AnalysisPointString"), 12, "KeyFindings");

            // ── ② 상대 분석 (both sides of the next fixture; the one that is not us is the opponent) ──
            foreach (var side in new[] { "NextFixture.HomeTeam", "NextFixture.AwayTeam" })
            {
                us.Value(side + ".HasTeamReport", side + ".NoTeamReportSupportingString", side + ".ExpectedTactic.IsValid", side + ".ExpectedTactic.FormationType",
                    side + ".ExpectedTactic.TacticSummaryString", side + ".ExpectedTacticalStyle.TacticalStyleName", side + ".ExpectedTacticalStyle.TacticalStyleString",
                    side + ".ExpectedTacticalStyle.TacticalStyleType", side + ".TeamReportGeneralPerformance");
                us.List(side + ".ExpectedTacticalStyle.InPossessionInstructionList", asDelivered, 12, side + ":IPInstructions");
                us.List(side + ".ExpectedTacticalStyle.OutOfPossessionInstructionList", asDelivered, 12, side + ":OOPInstructions");
                var chances = new Spec().Value("FormationType", "FormationStarted", "FormationTotalGames", "FormationTotalUsedOrFaced", "FormationUsedPercentage",
                    "FormationUsedMinutes", "ChancesCreated", "FormationChancesFrequency");
                // v4: FormationsUsed is a FormationAnalysis (In/OutPossessionFormations lists of FormationChances), not a list
                foreach (var ph in new[] { "InPossessionFormations", "OutPossessionFormations" })
                    us.List(side + ".ExpectedFormations.FormationsUsed." + ph, chances, 8, side + ":Used:" + ph);
                us.List(side + ".SetPieceDataInsights.SetPiecesAttackingInsights", asDelivered, 8, side + ":SetPiecesAttacking");
                us.List(side + ".SetPieceDataInsights.SetPiecesDefensiveInsights", asDelivered, 8, side + ":SetPiecesDefensive");
            }

            // ── v4 (jacob 12-08 '내가 쓰는 전술 vs 다른 전술'): our own 데이터 허브 › 사용한/상대한 포메이션 screen ──
            var ours = new Spec().Value("FormationType", "FormationStarted", "FormationTotalGames", "FormationTotalUsedOrFaced", "FormationUsedPercentage",
                "FormationUsedMinutes", "ChancesCreated", "FormationChancesFrequency");
            foreach (var grp in new[] { "FormationsUsed", "FormationsFaced" })
                foreach (var ph in new[] { "InPossessionFormations", "OutPossessionFormations" })
                    us.List("ExpectedFormations." + grp + "." + ph, ours, 10, "Us:" + grp + ":" + ph);

            // ── ③ 전술 익숙함 (the tactic in FM now) ──
            us.Value("Tactic.CurrentTacticSlotName", "Tactic.FormationName", "Tactic.HasTactic", "Tactic.RecommendedIPFormations", "Tactic.RecommendedOOPFormations");
            us.Value(Score("Tactic.TacticalEffectiveness").ToArray());
            us.Value(Score("Tactic.TacticalEffectiveness.TacticalUnderstanding").ToArray());
            us.Value(Score("Tactic.TacticalEffectiveness.PlayerBuyIn").ToArray());
            foreach (var a in Areas) us.Value(Score("Tactic.TacticalEffectiveness.TacticalUnderstanding." + a).ToArray());
            foreach (var f in new[] { "NoTacticError", "NoUpcomingMatchError", "NoLineupWarning", "IncompleteLineupWarning", "PlayerBelowThresholdWarning", "MultiplePlayersBelowThresholdWarning" })
                us.Value("Tactic.TacticalEffectiveness.StatusFlags." + f);

            // ── 데이터 허브 (jacob 12-08 15:30 KST "데이터허브 여기도 학습해서"): season team analysis + the hub's own views ──
            us.Context("IsTeamVisuals", true);
            string[] times = { "OneToFifteenMinutes", "SixteenToThirtyMinutes", "ThirtyOneToFortyFiveMinutes", "FortySixToSixtyMinutes", "SixtyOneToSeventyFiveMinutes", "SeventySixToNinetyMinutes", "NinetyPlusMinutes" };
            string[] assist = { "AssistLocationInsideBox", "AssistLocationOutsideBoxCentral", "AssistLocationOutsideBoxLeft", "AssistLocationOutsideBoxRight", "AssistLocationOwnHalf" };
            string[] posns = { "GoalKeeper", "DefenceLeft", "DefenceCentre", "DefenceRight", "WBLeft", "WBRight", "DefensiveMid", "MidfieldLeft", "MidfieldCentre", "MidfieldRight",
                "AttackingMidfieldLeft", "AttackingMidfieldCentre", "AttackingMidfieldRight", "Striker" };
            var shotType = new Spec().Value("ShotType", "SubjectStatValue");
            foreach (var g in new[] { "GoalAnalysisScoring", "GoalAnalysisConceding" })
            {
                foreach (var t in times) us.Value(g + ".GoalTimes." + t, g + ".GoalTimes." + t + ".SubjectStatValue");
                foreach (var z in Zones) us.Value(g + ".ShotLocationPitch." + z + ".SubjectStatValue");
                us.List(g + ".ShotTypeList", shotType, 8, g + ":ShotTypes");
                us.List(g + ".SummaryStrings", asDelivered, 8, g + ":Summary");
            }
            foreach (var a in new[] { "AssistAnalysisScoring", "AssistAnalysisConceding" })
            {
                foreach (var z in assist) us.Value(a + ".AssistLocations." + z, a + ".AssistLocations." + z + ".SubjectStatValue");
                us.List(a + ".AssistTypeDataList", asDelivered, 10, a + ":Types");
                us.List(a + ".SummaryStrings", asDelivered, 8, a + ":Summary");
            }
            foreach (var g in new[] { "AnalysisScoringPositions", "AnalysisConcedingPositions" })
                foreach (var ps in posns) us.Value(g + "." + ps, g + "." + ps + ".SubjectStatValue");
            us.Value("SetPieceAnalysis", "LastFiveMatchAnalysisProCount", "LastFiveMatchAnalysisConCount", "CanViewDataHub", "DataAnalystLevelInfo.AnalystLevelDescription");
            var segment = new Spec().Value("StatNameLabel", "StatNameLabelShort", "SubjectStatValue", "ComparisonStatValue", "MinStatValue", "MaxStatValue", "IsNegativeVariableType",
                "DisplayString", "PropertyValue", "MaxValue", "Highlight", "GraphPointX", "GraphPointY", "TGPText");
            us.Value("KeyFindingsVisuals.PerformanceSummary", "GeneralPerformanceVisual.PerformanceSummary", "GeneralPerformanceVisual.PerformanceSummaryExtended");
            foreach (var v in new[] { "KeyFindingsVisuals.OffensivePerformanceVisual", "KeyFindingsVisuals.DefensivePerformanceVisual", "KeyFindingsVisuals.GeneralPerformanceVisual", "GeneralPerformanceVisual" })
            {
                us.Value(v + ".PerformanceSummary", v + ".PerformanceSummaryExtended", v + ".GraphType");
                us.List(v + ".DataPointList", segment, 16, v + ":Points");
            }
            us.List("KeyFindingsVisuals.SubjectRecordList", segment, 16, "KeyFindings:Subject");
            us.List("TeamReportGeneralPerformance", segment, 16, "TeamReportGeneralPerformance");
            // The hub's own list of views for the team (names/categories of every graph FM offers).
            var view = new Spec().Value("GraphType", "PerformanceSummary", "PerformanceSummaryExtended", "VisualisationCategory", "VisualisationSubCategory", "AnalysisPointString", "TimeFrame",
                "PitchZoneIntensityBarMax", "XaxisData.StatNameLabel", "YaxisData.StatNameLabel")
                .List("DataPointList", segment, 16, "Points").List("PitchZonesList", new Spec().Value("PitchZoneIntensity", "SubjectStatValue"), 40, "Zones");
            us.List("VisualisationDropDownData", view, 40, "TeamViews");
            // A player of ours: the hub's player views (radar with FM's summary line).
            us.List("Players", new Spec().Context("human", Spec.Human).Value("Name", "AnalysisVisualisations.NoDataString", "AnalysisVisualisations.DefaultObservation.PerformanceSummary",
                    "AnalysisVisualisations.DefaultObservation.PerformanceSummaryExtended", "AnalysisVisualisations.DefaultObservation.GraphType")
                .List("AnalysisVisualisations.DefaultObservation.DataPointList", segment, 16, "Points")
                .List("AnalysisVisualisations.ObservationsList", view, 20, "Views"), 2, "PlayersHub");

            var spec = new Spec().Value("CurrentGameDate", "IsDuringMatch", "GameProcessing");
            // The "human" context wants the manager (a person): read him first so the lists below find him.
            spec.Lists.Add(new ListSpec { Path = "GameCurrentManager", Key = "Human", Item = new Spec { CaptureHuman = true }.Value("Name"), MaxItems = 1 });
            spec.Object(SeasonSpec.Team, us, "Us");
            spec.Object(SeasonSpec.Division, new Spec().Value("Name").List("XGStats", new Spec().Value("Team.Name", "Position", "XGPosition",
                "XGGoals.ActualValue", "XGGoals.EstimatedValue", "XGGoalsAgainst.ActualValue", "XGGoalsAgainst.EstimatedValue",
                "XGPoints.ActualValue", "XGPoints.EstimatedValue", "XGGoals.ActualValue.PropertyValue", "XGGoals.EstimatedValue.PropertyValue"), 30, "XGStats"), "League");
            return spec;
        }

        public static void Write(GameRecord raw, TimeSpan took)
        {
            try
            {
                Directory.CreateDirectory(Dir);
                var path = Path.Combine(Dir, "probe-datahunt-" + (++_n) + ".txt");
                var sb = new StringBuilder();
                sb.AppendLine("# FM 숨은 데이터 값 시험 (read only) " + DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss") + ", read took " + (int)took.TotalMilliseconds + " ms");
                sb.AppendLine("# (no answer) = FM gave nothing without its screen open");
                Append(sb, raw, 0);
                File.WriteAllText(path, sb.ToString(), new UTF8Encoding(false));
                int answered = Count(raw, true), all = Count(raw, false);
                Plugin.L.LogInfo("Probe: datahunt dumped (" + Path.GetFileName(path) + ", " + answered + "/" + all + " values answered)");
            }
            catch (Exception e) { Plugin.L.LogWarning("Probe: datahunt write failed: " + e.Message); }
        }

        private static int Count(GameRecord r, bool answered) =>
            r.Values.Count(v => !answered || v.Value != null) + r.Lists.Values.Sum(l => l.Sum(i => Count(i, answered)));

        private static void Append(StringBuilder sb, GameRecord r, int depth)
        {
            var ind = new string(' ', depth * 2);
            foreach (var p in r.Values) sb.Append(ind).Append(p.Key).Append(" = ").AppendLine(p.Value == null ? "(no answer)" : Cut(p.Value));
            foreach (var p in r.Lists)
            {
                r.ListNotes.TryGetValue(p.Key, out var note);
                sb.Append(ind).Append('[').Append(p.Key).Append("] ").Append(p.Value.Count).Append(" items ").AppendLine(note ?? "");
                int i = 0;
                foreach (var item in p.Value) { sb.Append(ind).Append("  #").Append(i++).AppendLine(); Append(sb, item, depth + 2); }
            }
            foreach (var n in r.ListNotes.Where(n => !r.Lists.ContainsKey(n.Key))) sb.Append(ind).Append('[').Append(n.Key).Append("] ").AppendLine(n.Value);
        }

        private static string Cut(string s) { s = s.Replace('\n', ' ').Replace('\r', ' '); return s.Length > 300 ? s.Substring(0, 300) + "…" : s; }
    }
}
