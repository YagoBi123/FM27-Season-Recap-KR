using System;
using System.IO;
using Xunit;

namespace SeasonReview.Tests
{
    // save-shelf-v1: opening another save must not wipe this one's notes.
    [Collection("LeagueForm serial")]
    public sealed class SaveShelfTests : IDisposable
    {
        private readonly string _dir = Directory.CreateDirectory(Path.Combine(Path.GetTempPath(), "shelf-" + Guid.NewGuid().ToString("N"))).FullName;
        private readonly string _form = LeagueForm.File;

        public void Dispose() { LeagueForm.File = _form; Directory.Delete(_dir, true); }

        private static SeasonData League(string save, int played, int won, string season = "2026/27")
        {
            var d = new SeasonData { Career = save, Club = "A", Season = season, Division = "L" };
            foreach (var (team, place) in new[] { ("A", 1), ("B", 2) })
                d.Standings.Add((team, place, new LeagueRecord { Played = played, Won = won, Lost = played - won }, won * 3));
            return d;
        }

        [Fact]
        public void LeagueFormComesBackAfterAnotherSave()
        {
            LeagueForm.File = Path.Combine(_dir, "form.json");
            LeagueForm.Update(League("one", 1, 0)); Assert.Equal("W", LeagueForm.Update(League("one", 2, 1))["A"]);
            LeagueForm.Update(League("two", 5, 2)); LeagueForm.Update(League("two", 6, 2));
            Assert.Equal("WL", LeagueForm.Update(League("one", 3, 1))["A"]);
            Assert.Equal("LW", LeagueForm.Update(League("two", 7, 3))["A"]);
            LeagueForm.Update(League("one", 1, 1, "2027/28"));   // a new season of the same save: no file more
            Assert.Equal(3, Directory.GetFiles(_dir).Length);
        }
    }
}
