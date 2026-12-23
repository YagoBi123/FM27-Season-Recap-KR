using System.Collections.Generic;
using System.Text.Json;
using SeasonReview;
using Xunit;

namespace SeasonReview.Tests
{
    // dh-goal-v1: FM 데이터 허브 › 골 기록 분석 read. Values are the ones the PC test dumped on 12-22 (Birmingham test save,
    // datahub-1222/pc-result/probe-datahub-1.txt): time bands arrive as typed values (DisplayValue = the count, PropertyValue = bar height).
    public class GoalHubTests
    {
        private static GameRecord Hub()
        {
            var h = new GameRecord();
            int[] gf = { 7, 10, 17, 11, 13, 3, 2 }, ga = { 11, 18, 6, 7, 13, 13, 5 };
            for (int i = 0; i < 7; i++)
            {
                string t = SeasonSpec.GoalHubTimes[i];
                h.Values["GoalAnalysisScoring.GoalTimes." + t] = "SI.Bindable.DynamicReference";
                h.Values["GoalAnalysisScoring.GoalTimes." + t + ".DisplayValue"] = gf[i].ToString();
                h.Values["GoalAnalysisScoring.GoalTimes." + t + ".PropertyValue"] = "41.1764717102051";
                h.Values["GoalAnalysisConceding.GoalTimes." + t + ".DisplayValue"] = ga[i].ToString();
            }
            int[] zf = { 9, 32, 1, 1, 5, 6, 4, 5, 0, 0, 0, 0, 0 };
            for (int i = 0; i < 13; i++) h.Values["GoalAnalysisScoring.ShotLocationPitch." + SeasonSpec.GoalHubZones[i] + ".SubjectStatValue"] = zf[i].ToString();
            h.Values["GoalAnalysisConceding.ShotLocationPitch.LocationSixYardBox.SubjectStatValue"] = "11";   // one of 13 only: the row must be dropped
            int[] al = { 9, 19, 9, 13, 5 };
            for (int i = 0; i < 5; i++) h.Values["AssistAnalysisScoring.AssistLocations." + SeasonSpec.GoalHubAssist[i]] = al[i].ToString();
            for (int i = 0; i < 14; i++) h.Values["AnalysisScoringPositions." + SeasonSpec.GoalHubPosns[i]] = i == 13 ? "23" : "0";
            GameRecord Kind(string k, string v) { var r = new GameRecord(); r.Values["."] = "SI.Bindable.DynamicReference"; r.Values["DisplayValue"] = k; r.Values["PropertyValue"] = v; return r; }
            h.Lists["GoalAnalysisScoring:How"] = new List<GameRecord> { Kind("정확한 슛", "38"), Kind("헤더", "7") };
            h.Lists["AssistAnalysisScoring:How"] = new List<GameRecord> { Kind("크로스", "19"), Kind("스루패스", "18") };
            var say = new GameRecord(); say.Values["."] = "지난 49경기 동안 55개의 도움 중 19개를 크로스로 성공시켰습니다.";
            h.Lists["AssistAnalysisScoring:Say"] = new List<GameRecord> { say };
            var shape = new GameRecord();
            shape.Values["FormationType"] = "4-2-3-1 DM AM 넓게"; shape.Values["FormationUsedMinutes"] = "2489"; shape.Values["ChancesCreated"] = "33";
            shape.Values["FormationTotalGames"] = "32"; shape.Values["FormationUsedPercentage"] = "52.4994735717773"; shape.Values["FormationChancesFrequency"] = "75";
            h.Lists[SeasonSpec.FacedIp] = new List<GameRecord> { shape };
            return h;
        }

        [Fact]
        public void ReadsCountsNotBarHeights()
        {
            var r = new GameRecord();
            r.Lists[SeasonSpec.GoalHub] = new List<GameRecord> { Hub() };
            using var doc = JsonDocument.Parse(LiveStats.Build(r, out _, out _));
            var hub = doc.RootElement.GetProperty("hub");
            var f = hub.GetProperty("f");
            Assert.Equal(17, f.GetProperty("t")[2].GetInt32());
            Assert.Equal(32, f.GetProperty("z")[1].GetInt32());
            Assert.Equal(23, f.GetProperty("pos")[13].GetInt32());
            Assert.Equal("정확한 슛", f.GetProperty("how")[0].GetProperty("k").GetString());
            Assert.Equal(19, f.GetProperty("ah")[0].GetProperty("v").GetInt32());
            Assert.Equal(49, f.GetProperty("n").GetInt32());
            var a = hub.GetProperty("a");
            Assert.Equal(18, a.GetProperty("t")[1].GetInt32());
            Assert.False(a.TryGetProperty("z", out _));   // half-answered row is left out
            Assert.Equal(33, hub.GetProperty("faced").GetProperty("ip")[0].GetProperty("ch").GetInt32());
        }

        [Fact]
        public void NoAnswerMeansNoHub()
        {
            var r = new GameRecord();
            r.Lists[SeasonSpec.GoalHub] = new List<GameRecord> { new GameRecord() };
            using var doc = JsonDocument.Parse(LiveStats.Build(r, out _, out _));
            Assert.False(doc.RootElement.TryGetProperty("hub", out _));
        }
    }
}
