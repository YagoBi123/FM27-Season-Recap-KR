using System;
using System.Collections.Generic;
using System.IO;
using Xunit;

namespace SeasonReview.Tests
{
    public class SeasonPreviewTests
    {
        private static GameRecord Row(string team, int pos, int played, int pts, string fate = null)
        {
            var r = new GameRecord();
            r.Values["Team.Name"] = team; r.Values["TablePosition"] = pos.ToString(); r.Values["LeagueGamesPlayed"] = played.ToString();
            r.Values["LeaguePoints"] = pts.ToString(); r.Values["LeagueGamesWon"] = "20"; r.Values["LeagueGoalsFor"] = "70"; r.Values["LeagueGoalsAgainst"] = "30";
            if (fate != null) r.Values["LeagueFate.Name"] = fate;
            return r;
        }

        [Fact]
        public void LastSeasonTableAndMediaPredictionComeOut()
        {
            var root = new GameRecord();
            root.Values["CurrentGameDate"] = "2028-07-09";
            root.Values[SeasonSpec.Division + ".Name"] = "프리미어 리그";
            var div = new GameRecord(); var stage = new GameRecord();
            // an empty friendly-like stage and the real league stage (the one whose teams played wins)
            var empty = new GameRecord(); empty.Lists[SeasonPreview.Table] = new List<GameRecord> { Row("A", 1, 0, 0), Row("B", 2, 0, 0), Row("C", 3, 0, 0), Row("D", 4, 0, 0) };
            stage.Lists[SeasonPreview.Table] = new List<GameRecord> { Row("아스날", 2, 38, 89), Row("맨체스터 시티", 1, 38, 91, "Champions"), Row("레스터", 19, 38, 30, "Relegated"), Row("웨스트햄", 18, 38, 33, "Relegated") };
            div.Lists[SeasonPreview.Stages] = new List<GameRecord> { empty, stage };
            root.Lists[SeasonPreview.Div] = new List<GameRecord> { div };
            var m1 = new GameRecord(); m1.Values["Team.Name"] = "브래드포드 시티"; m1.Values["MediaExpectedPosition"] = "18";
            var m2 = new GameRecord(); m2.Values["Team.Name"] = "맨체스터 시티"; m2.Values["MediaExpectedPosition"] = "1"; m2.Values["OddsString"] = "6/4";
            var m3 = new GameRecord(); m3.Values["Team.Name"] = "아무개"; m3.Values["MediaExpectedPosition"] = "0";
            root.Lists[SeasonPreview.Media] = new List<GameRecord> { m1, m2, m3 };
            string j = SeasonPreview.BuildJson(root, 2028);
            Assert.Contains("\"ok\":true", j);
            Assert.Contains("\"y\":2028", j);
            Assert.True(j.IndexOf("맨체스터 시티\",\"fate\"", StringComparison.Ordinal) < j.IndexOf("아스날", StringComparison.Ordinal));   // ordered by place
            Assert.Contains("\"zone\":\"champion\"", j);
            Assert.Contains("\"zone\":\"down\"", j);
            Assert.DoesNotContain("\"A\"", j);
            Assert.Contains("6/4", j);
            Assert.DoesNotContain("아무개", j);
            Assert.True(j.IndexOf("\"pos\":1", j.IndexOf("media", StringComparison.Ordinal), StringComparison.Ordinal) > 0);
        }

        [Fact]
        public void LastSeasonLeadersComeOutTopFive()
        {
            var root = new GameRecord();
            GameRecord P(string n, string team, string v) { var x = new GameRecord(); x.Values["Player.Name"] = n; x.Values["Team.Name"] = team; x.Values["StatValue"] = v; return x; }
            var goals = new GameRecord(); goals.Values["PlayerStats.StatValueHeader"] = "골";
            goals.Lists[SeasonPreview.LeadRows] = new List<GameRecord> { P("홀란", "맨체스터 시티", "31"), P("", "x", "1"), P("살라", "리버풀", "24") };
            var none = new GameRecord(); none.Values["PlayerStats.StatValueHeader"] = "도움";   // no rows: left out
            root.Lists[SeasonPreview.Lead + SeasonSpec.LeagueStatTypes[1]] = new List<GameRecord> { goals };
            root.Lists[SeasonPreview.Lead + SeasonSpec.LeagueStatTypes[2]] = new List<GameRecord> { none };
            string j = SeasonPreview.BuildJson(root, 2028);
            Assert.Contains("\"lead\":[{\"type\":" + SeasonSpec.LeagueStatTypes[1], j);
            Assert.Contains("홀란", j);
            Assert.Contains("\"value\":31", j);
            Assert.DoesNotContain("도움", j);
            Assert.Contains("\"ok\":false", j);   // leaders alone do not make a preview
        }

        [Fact]
        public void RollOfHonourComesOutNewestFirst()
        {
            var root = new GameRecord(); var div = new GameRecord();
            GameRecord H(string y, string w, string s2) { var h = new GameRecord(); h.Values["Year"] = y; h.Values["FirstPlaced.Name"] = w; if (s2 != null) h.Values["SecondPlaced.Name"] = s2; return h; }
            div.Lists[SeasonPreview.Hist] = new List<GameRecord> { H("2025/26", "아스날", "리버풀"), H("2027/28", "맨체스터 시티", null), H("2026/27", "리버풀", "아스날"), H("2028/29", "미래", null), H("??", "없음", null) };
            root.Lists[SeasonPreview.HistDiv] = new List<GameRecord> { div };
            string j = SeasonPreview.BuildJson(root, 2028);
            Assert.Contains("\"ok\":true", j);
            Assert.True(j.IndexOf("2027", StringComparison.Ordinal) < j.IndexOf("2026", StringComparison.Ordinal));
            Assert.DoesNotContain("미래", j);
            Assert.DoesNotContain("없음", j);
            Assert.Equal(2027, SeasonPreview.StartYear("2027/28"));
            Assert.Equal(0, SeasonPreview.StartYear("27/28"));
        }

        [Fact]
        public void NothingReadMeansNotOk()
        {
            string j = SeasonPreview.BuildJson(new GameRecord(), 2028);
            Assert.Contains("\"ok\":false", j);
            Assert.Contains("empty", j);
        }

        [Fact]
        public void RequestNeedsAYear()
        {
            Assert.Contains("false", SeasonPreview.Request("y=abc"));
            Assert.Contains("true", SeasonPreview.Request("y=2028"));
            Assert.Equal(2028, SeasonPreview.WantYear);
        }

        [Fact]
        public void PreviewBookKeepsTheCallPerCareerClubAndSeason()
        {
            string file = Path.Combine(Path.GetTempPath(), "prv-book-" + Guid.NewGuid().ToString("N") + ".json");
            PreviewBook.File = file; PreviewBook.Reset();
            try
            {
                const string A = "Bradford|2026-07-01", B = "Bradford New|2028-07-01";
                Assert.Contains("true", PreviewBook.Save("{\"Career\":\"" + A + "\",\"Club\":\"브래드포드 시티\",\"Season\":\"2028/29\",\"Pos\":15,\"Lo\":13,\"Hi\":18,\"Fav\":\"맨체스터 시티\",\"Hit\":3,\"Done\":5,\"Total\":8}"));
                Assert.Contains("false", PreviewBook.Save("{\"Career\":\"" + A + "\",\"Club\":\"브래드포드 시티\",\"Season\":\"2028/29\",\"Lo\":0}"));
                Assert.Contains("false", PreviewBook.Save("{\"Club\":\"브래드포드 시티\",\"Season\":\"2028/29\",\"Lo\":13,\"Hi\":18}"));   // no career: refused
                Assert.Contains("false", PreviewBook.Save("not json"));
                PreviewBook.Reset();
                var e = PreviewBook.Find(A, "브래드포드 시티", "2028/29");
                Assert.NotNull(e);
                Assert.Equal(13, e.Lo);
                Assert.Equal(18, e.Hi);
                Assert.Equal(3, e.Hit);
                Assert.Null(PreviewBook.Find(A, "브래드포드 시티", "2027/28"));
                Assert.Null(PreviewBook.Find(B, "브래드포드 시티", "2028/29"));   // a new career of the same club / another save
                Assert.Null(PreviewBook.Find(null, "브래드포드 시티", "2028/29"));
            }
            finally { PreviewBook.File = null; PreviewBook.Reset(); if (File.Exists(file)) File.Delete(file); }
        }
    }
}
