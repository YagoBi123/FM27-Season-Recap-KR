using System;
using System.IO;
using System.Linq;
using Xunit;

namespace SeasonReview.Tests
{
    /// <summary>The book's file is one for the whole program, and other tests build reports that write to it: these run alone.</summary>
    [CollectionDefinition("YouthBook", DisableParallelization = true)] public class YouthBookAlone { }

    /// <summary>youth-one-v1: a player FM hands over without his number stays one man in the youth book.</summary>
    [Collection("YouthBook")]
    public class YouthOneTests : IDisposable
    {
        private readonly string _before = YouthBook.File, _file = Path.Combine(Path.GetTempPath(), "youth-one-" + Guid.NewGuid().ToString("N") + ".json");
        public YouthOneTests() { YouthBook.File = _file; }
        public void Dispose() { YouthBook.File = _before; File.Delete(_file); }

        private static SeasonData Read(int day, params (string Name, uint? Id)[] youth)
        {
            var d = new SeasonData { Season = "2028/29", Career = "one", Club = "A", Date = new DateTime(2028, 9, day) };
            foreach (var (name, id) in youth) d.YouthPlayers.Add(new PlayerSeason { Name = name, PersonId = id, Age = 17, YouthTeam = "U18" });
            return d;
        }
        private static string Keys(SeasonData d) => string.Join(" ", YouthBook.Update(d).Keys.OrderBy(k => k, StringComparer.Ordinal));

        [Fact]
        public void AReadWithoutHisNumberKeepsHimOneMan()
        {
            Assert.Equal("id:1 id:2", Keys(Read(1, ("Kim", 1), ("Lee", 2))));
            var again = YouthBook.Update(Read(2, ("Kim", null), ("Lee", 2)));
            Assert.Equal(2, again.Count); Assert.Null(again["id:1"].Left); Assert.Equal("2028-09-02", again["id:1"].LastSeen);
        }

        [Fact]
        public void ANewManWithoutANumberWaitsForIt()
        {
            Assert.Equal("id:2", Keys(Read(1, ("Lee", 2)))); Assert.Equal("id:2", Keys(Read(2, ("Lee", 2), ("Park", null))));
            Assert.Equal("id:2 id:3", Keys(Read(3, ("Lee", 2), ("Park", 3))));
        }

        [Fact]
        public void AnOldEntryByNameGoesOnUnderHisNumber()
        {
            Assert.Equal("name:Kim", Keys(Read(1, ("Kim", null))));   // nobody has a number in this read: kept by name as before
            var now = YouthBook.Update(Read(5, ("Kim", 1), ("Lee", 2)));
            Assert.Equal(2, now.Count); Assert.Equal("~2028/29", now["id:1"].Joined);
        }

        [Fact]
        public void ABookThatHoldsHimTwiceIsMended()
        {
            Keys(Read(1, ("Kim", null))); string text = File.ReadAllText(_file);
            File.WriteAllText(_file, text.Replace("\"Players\":{", "\"Players\":{\"id:1\":{\"Key\":\"id:1\",\"Name\":\"Kim\",\"PersonId\":1,\"FirstSeason\":\"2027/28\",\"LastSeason\":\"2028/29\",\"Joined\":\"2027-08-01\"},"));
            var now = YouthBook.Update(Read(2, ("Kim", 1))); Assert.Equal("id:1", Assert.Single(now).Key); Assert.Equal("2027-08-01", now["id:1"].Joined);
        }

        [Fact]
        public void TwoMenOfOneNameStayTwo()
        {
            Assert.Equal("id:1 id:2", Keys(Read(1, ("Kim", 1), ("Kim", 2)))); Assert.Equal("id:1 id:2", Keys(Read(2, ("Kim", 1), ("Kim", 2))));
        }

        private static SeasonData Aged(string season, int day, string name, uint? id, int age)
        {
            var d = Read(day, ("Lee", 2)); d.Season = season; d.Date = new DateTime(int.Parse(season.Substring(0, 4)), 9, day);
            d.YouthPlayers.Add(new PlayerSeason { Name = name, PersonId = id, Age = age, YouthTeam = "U18" }); return d;
        }

        [Fact]
        public void AnotherManOfTheSameNameYearsLaterIsNotHim()
        {
            YouthBook.Update(Aged("2028/29", 1, "Kim", 1, 17));
            var now = YouthBook.Update(Aged("2033/34", 1, "Kim", null, 16));   // the first Kim would be 22: no number is lent to the boy
            Assert.Null(now["id:1"].LastSeen == "2033-09-01" ? "taken" : null);
            Assert.Contains("id:9", YouthBook.Update(Aged("2033/34", 2, "Kim", 9, 16)).Keys);
        }

        [Fact]
        public void MendingKeepsWhatOnlyTheOldEntrySaw()
        {
            Keys(Read(1, ("Kim", null))); string text = File.ReadAllText(_file);
            text = text.Replace("\"FirstGoal\":null", "\"FirstGoal\":\"2028-08-20\"").Replace("\"Loans\":null", "\"Loans\":[{\"D\":\"2028-08-02\",\"Club\":\"B\"}]");
            File.WriteAllText(_file, text.Replace("\"Players\":{", "\"Players\":{\"id:1\":{\"Key\":\"id:1\",\"Name\":\"Kim\",\"PersonId\":1,\"FirstAge\":16,\"FirstSeason\":\"2027/28\",\"LastSeason\":\"2028/29\",\"Joined\":\"2027-08-01\"},"));
            var e = Assert.Single(YouthBook.Update(Read(2, ("Kim", 1)))).Value;
            Assert.Equal("2028-08-20", e.FirstGoal); Assert.Equal("B", Assert.Single(e.Loans).Club); Assert.Equal("2027/28", e.FirstSeason);
        }

        [Fact]
        public void ABrokenBookIsPutAsideAndNeverLost()
        {
            Keys(Read(1, ("Kim", 1), ("Lee", 2))); File.WriteAllText(_file, "{\"broken");
            try { YouthBook.Update(Read(2, ("Kim", 1))); Assert.Equal("{\"broken", File.ReadAllText(_file + ".bad")); }
            finally { File.Delete(_file + ".bad"); File.Delete(_file + ".bak"); }
        }
    }

    /// <summary>var-plain-v1: a question or a denial in the commentary is no call.</summary>
    public class VarLineTests
    {
        [Theory]
        [InlineData("VAR 판독, 골로 인정될까요?")] [InlineData("VAR, 주심이 화면을 봅니다")]
        public void NotYet(string line) => Assert.Equal(VarLine.Says.Checking, VarLine.Read(line));
        [Theory]
        [InlineData("VAR 판독, 골이 인정 안 됩니다")] [InlineData("VAR 판독 결과 오프사이드입니다! 골이 취소됩니다")]
        public void Off(string line) => Assert.Equal(VarLine.Says.Off, VarLine.Read(line));
        [Fact] public void Stands() => Assert.Equal(VarLine.Says.Stands, VarLine.Read("VAR 판독 결과 오프사이드가 아닙니다. 골이 인정됩니다"));
    }
}
